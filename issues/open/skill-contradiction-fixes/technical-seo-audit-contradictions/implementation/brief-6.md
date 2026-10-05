# Brief 6: second-agent acceptance → decisions.md

## 1. Goal

You are the accepting second agent (plan D6), separate from scanners, verifier, and judge. Produce the final per-row decision file `decisions.md` that drives the fix wave.

## 2. Numbered acceptance criteria

1. `.temp/technical-seo-audit-contradictions/decisions.md` holds one `final:` line per R01..R52 in order: `fix A|B|neither:<replacement>` / `no-fix:look-alike` / `no-fix:unsure` / `no-fix:excluded` / `no-fix:policy-blocked` / `no-fix:stale-unconfirmed`.
2. For the single `true (no-evidence)` row R29, read the judge's pick (`pick: A` — the line-174 self-referencing-canonical rule stands over the line-182 flag and line-273 penalty) and the row context in `subroutines/validation/ecommerce-seo-validation.md`. Accept it, or reject with exactly one typed reason: `breaks-reader` (name the reader; the row becomes evidenced for the other side), `not-same-case` (reclassed unsure), `real-tie` (apply the count rule below). Record pick, your decision, and reason verbatim in decisions.md.
3. Count rule for `real-tie`: the side with more occurrences in the text injected for that route wins — grep the skill for each side's proposition and count occurrences in files the route loads (`ecommerce-seo-validation.md` route → that file plus its kit/libraries references). Equal counts → judge pick stands. Record counts.
4. For every `true` row whose evidence cites a fetched dated source (R26, R27, R37, and any other stale-fact marked true on a dated source), independently re-fetch that source (bash `curl -sL` or equivalent), confirm the quoted claim is present, and record `quote-confirmed: <URL> <retrieved-date> "<short quote>"`. If a source cannot be fetched, mark the row `no-fix:stale-unconfirmed` with the attempted URL and error — never confirm from memory.
5. For every evidenced `true` row, copy the verifier's winning side verbatim as the final pick, and mark `commit-prefix: fix` (evidenced) or `k4-policy:` / `k4-tie:` (judge-decided rows only: R29, plus any evidenced row where you overrode nothing — evidenced rows keep `fix`).
6. Every `look-alike`, `unsure`, `excluded` (R28), `policy-blocked` (R48) row gets its `no-fix:` line. No row is skipped.
7. No file is edited outside `.temp/`; no commit.

## 3. Read-first list

- Your worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/technical-seo-audit-contradictions-u6`
- `.temp/technical-seo-audit-contradictions/rows.md` (52 candidates)
- `.temp/technical-seo-audit-contradictions/verdicts.md` (evidence verdicts)
- `.temp/technical-seo-audit-contradictions/judge.md` (blind picks — read only for R29 and any row you need)
- `.claude/skills/test-audit-technical-seo/subroutines/validation/ecommerce-seo-validation.md` (R29 context, lines ~170-280)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned output: `.temp/technical-seo-audit-contradictions/decisions.md` (gitignored; nothing committed).

Entry format:

```
R<NN> | final: fix A|B | fix neither:<replacement> | no-fix:<reason>
commit-prefix: fix|k4-policy|k4-tie        (fix rows only)
decision-path: evidence|judge+accept|judge+tie-count|quote-confirmed-stale
note: <one line: typed rejection reason, tie counts, or quote-confirmation cite>
```

Known inputs: R29 judge pick is A; verifier verdicts carry the evidenced winners and fetched-source cites for stale-fact rows; R28 excluded; R48 policy-blocked.

## 5. Do-not, reasons and exceptions

- Do not re-litigate evidenced rows: evidence wins, you only copy the winner. Reason: your authority is typed rejection on judge picks and quote confirmation on stale facts. Exception: none.
- Do not confirm a stale-fact quote without a fresh successful fetch this session. Reason: standing rule — no confirmed quote, no fix. Exception: none.
- Do not edit skill files or commit. Reason: fixes are the next wave. Exception: none.
- Return a mismatch with evidence to A instead of changing scope; the exception is a revised brief.

Restated: evidence wins copy-through, no memory confirmation, no edits, no scope change without a revised brief.

## 6. Ordered steps

1. Read rows.md, verdicts.md fully; read judge.md entry for R29 (+ stale-fact rows as needed).
2. Decide R29 per AC2-3; write its entry.
3. Re-fetch each dated source cited in true stale-fact verdicts; write `quote-confirmed` or `no-fix:stale-unconfirmed` per AC4.
4. Emit decisions.md for all 52 rows in order (AC1, AC5, AC6).
5. Verify: `grep -c "^R" decisions.md` = 52; every fix row has commit-prefix and decision-path.

Advisory size: 52 rows (mostly copy-through), 2-4 fetches, under 40 turns.

## 7. Commands

```bash
test -s .temp/technical-seo-audit-contradictions/decisions.md && grep -cE "^R[0-9]{2} \| final:" .temp/technical-seo-audit-contradictions/decisions.md
# must print 52
grep -c "final: fix" .temp/technical-seo-audit-contradictions/decisions.md   # report the count
```

## 8. Done-when, evidence and report

Done when decisions.md has all 52 rows, R29's accept/reject is recorded with its typed path, and every stale-fact true row carries a fresh `quote-confirmed` cite or `stale-unconfirmed`. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

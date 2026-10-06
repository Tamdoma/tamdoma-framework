# Brief 4: evidence verdicts on rows.md

## 1. Goal

Class every candidate row in `rows.md` (52 rows, R01..R52) and record the deciding evidence for each true row. Plan decisions D2, D4. You are the evidence verifier — a separate agent from the scanners; you did not propose these rows.

## 2. Numbered acceptance criteria

1. Every R01..R52 row gets a final class: `true`, `look-alike`, or `unsure`, written to `.temp/technical-seo-audit-contradictions/verdicts.md`.
2. Every `true` row records the deciding evidence in rank order: (a) code or test in the repo > (b) a confirmed same-field consumer > (c) a dated primary source > (d) computation (formula source + exact inputs + computed value). Rows with no available evidence are marked `true (no-evidence)` — they go to the judge path, so do not pick a side for them yourself.
3. `stale-fact` true rows: attempt to fetch the dated primary source (e.g. via `curl -sL`, `WebFetch` unavailable — use bash network tools; if no network or the source cannot be fetched, mark `source-unfetchable` and record the attempted URL and error). Never use model memory as a source.
4. `wrong-fact` rows: record the formula source path/URL, the exact inputs, and the computed value.
5. Flags honored: `excluded-line` rows get class `excluded` (no evidence search); rows whose only conflict is a `byte-stable` `description:` value get class `policy-blocked` with a note; `external-side` rows are still classified (the report lists them as seed candidates).
6. No skill file is edited; no commit. Only `verdicts.md` is written.
7. Where the scan quote is wrong (wrong line number, misquote), correct it in the verdict entry and mark `quote-corrected`.

## 3. Read-first list

- Your worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/technical-seo-audit-contradictions-u4`
- `.temp/technical-seo-audit-contradictions/rows.md` (the merged scan — already copied in)
- `.claude/skills/test-audit-technical-seo/` all files (evidence ground)
- `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts`, `prepare-analysis-directory.ts`, `schemas/existing-url-inventory.schema.json` (code evidence)
- Repo evidence outside the skill is fair game for deciding (handoff schema, registries, tests) but rows are only fixed inside the skill.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned output: `.temp/technical-seo-audit-contradictions/verdicts.md` (gitignored; nothing committed).

Verdict entry format:

```
R<NN> | class: true|true (no-evidence)|look-alike|unsure|excluded|policy-blocked
deciding-evidence: <type>: <cite with file:line or URL+date or formula+inputs=value>
note: <one line>
```

Evidence rules:
- `look-alike` needs the reason the two sides coexist (different scope, different unit, different context).
- `unsure` needs what is missing to decide.
- For `true`, pick the winning side only when evidence exists; name it. When both sides are wrong, say so and give the evidence-supported replacement.
- Contradictions about file routing, frontmatter enums, or produced/consumed keys are decidable from repo code (registries, handoff schema, consumer skills) — grep `.claude/hooks/`, `.claude/skills/*/SKILL.md` `consumes:`/`produces:` blocks, `.claude/schemas/`.
- Stale-fact candidates need dated primary sources (e.g. Google Search Central). Try the fetch; record URL, retrieval status, and the confirming quote if fetched.

## 5. Do-not, reasons and exceptions

- Do not edit any skill file. Reason: fixes are a later wave from decisions.md. Exception: none.
- Do not mark `true` on vibes — every true row needs evidence or the explicit `no-evidence` tag. Reason: the judge path exists for evidence-free rows.
- Do not change a row's class to fit a count. Reason: independent classification is the check on the judge.
- Do not fetch sources for rows that are already `look-alike`/`excluded`/`policy-blocked`. Reason: wasted calls. Exception: a stale-fact row you believe is true despite a flag — classify it, then fetch.
- Return a mismatch with evidence to A instead of changing scope; the exception is a revised brief.

Restated: no edits, evidence or explicit no-evidence on every true row, no scope change without a revised brief.

## 6. Ordered steps

1. Read `rows.md` fully; list all 52 ids.
2. For each row, open both cited files at the cited lines; verify the quotes (correct + `quote-corrected` when off).
3. Search for deciding evidence inside the skill first, then the repo; fetch dated sources for stale-fact true candidates.
4. Write `verdicts.md` in row order with the format above (AC1-5, AC7).
5. Verify: every R01..R52 id appears exactly once.

Advisory size: 52 rows, under 120 turns.

## 7. Commands

Artifact check:

```bash
test -s .temp/technical-seo-audit-contradictions/verdicts.md && grep -cE "^R[0-9]{2} \|" .temp/technical-seo-audit-contradictions/verdicts.md
# must print 52
```

## 8. Done-when, evidence and report

Done when verdicts.md holds one verdict per row, every true row has deciding evidence or the `no-evidence` tag, and the count check prints 52. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

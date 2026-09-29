# Brief U6: rendered-review chrome findings

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/chrome-copy-u6

## 1. Goal

Route rendered-review chrome findings to `chrome.json` repairs (plan
D11; brief criterion 4B).

## 2. Numbered acceptance criteria

1. `ReviewFinding` gains `{kind:"chrome", field, failure}` with
   schema validation; envelope repairs widen to
   `kind:"assignment"|"chrome"` with matching items typing.
2. `verify-rendered-review.ts` merges a site's chrome findings into
   one repair entry `{unit_id:site,
   path:site/04-content/chrome.json, kind:"chrome", items,
   spec_path:site review}`; a failed review with only chrome findings
   no longer trips `REVIEW_FINDINGS_MISSING`.
3. `apply-review-repair.ts` selects the `kind:"assignment"` entry, so
   a coexisting chrome entry never breaks assignment repair.
4. `rendered-satellite-review.md` Step 4 map gains the chrome row
   (near-repeat chrome finding naming `04-content/chrome.json` and the
   field); P2 judgment text is otherwise unchanged.
5. `rendered-review-verify.md` documents the chrome merge in step 5.
6. Extended `satellite-review-records.test.ts` is green.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/_shared/libraries/satellite-review-records.ts`
  (`ReviewFinding`, `parseFinding`, envelope types)
- `.claude/skills/_shared/libraries/satellite-review-records.test.ts`
  (pattern to copy)
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`
  (merge section)
- `.claude/skills/dev-render-satellite/scripts/apply-review-repair.ts`
  (entry lookup ~143)
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`
  (Step 4 map)

## 4. Change list and needed interfaces

Must land first: none (no shared-lib import). Owned paths: the two
libraries/scripts above plus their test, `apply-review-repair.ts`,
and the two subroutine docs. Finding shape:
`{kind:"chrome", field:"nav_labels:/services"|"menu_label"|"not_found.heading"|...|"footer_line"|"strapline",
failure:"<peer>, <kind>, <region>, <evidence>"}`.
No new applier script: remediation is the content chrome repair lane
plus re-render and re-review (plan open limitation).

## 5. Do-not, reasons and exceptions

- Do not change P2 judgment rules or coverage; only the findings map
  and merge gain chrome. Exception: none.
- Do not write an applier for chrome entries. Exception: none.
- Do not touch content verify, renderer output, or audit. Exception:
  return a mismatch with evidence instead of changing scope; only a
  revised brief from B authorizes change.
- Reasons restated: criterion 4B scope, unit ownership, minimal diff.

## 6. Ordered steps

1. Records type + parse + test (criteria 1, 6); red then green.
2. Gate merge (criterion 2).
3. Repair lookup filter (criterion 3).
4. Two doc rows (criteria 4-5).
5. §7 gate. About 6 files, under 24 turns.

## 7. Commands

Setup once from the worktree root: `bun install` (only if
`node_modules/` is absent). Targeted evidence:
`bun test ./.claude/skills/_shared/libraries/satellite-review-records.test.ts`.
Changed-test gate, run last from the worktree root:

```bash
export AKROGON_BASE=ccf6365578f73af526dbc905b5276e1b6a78663b
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted green output. Commit only
owned files with message `chrome-copy u6: rendered-review chrome
findings`, return the commit id with the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

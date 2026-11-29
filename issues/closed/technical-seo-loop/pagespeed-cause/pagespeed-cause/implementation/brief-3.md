# Worker brief 3 — triage pagespeed rules (U3)

## 1. Goal

Implement plan decision D8 of leaf `pagespeed-cause`: the three existing `pagespeed` Rule Table rows in `subroutines/validation/spider-findings-triage.md` gain four triage rules as guidance text, with the rows' severity carriers and banding unchanged. Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/technical-seo-loop/pagespeed-cause/pagespeed-cause/plan.md` (read D8/D9 verbatim before editing).

## 2. Numbered acceptance criteria

1. Only `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` changes, and only the guidance (last) cells of the three `pagespeed` rows (the rows whose When cell starts `` `band` ``). No When, Class, Fixability, or other row changes; no Process-step edit; no other file touched.
2. The exact texts in section 4 land verbatim (wording is the artifact — do not rephrase).
3. The existing guidance sentences of each row stay in place first; the new sentences append after them in the same cell.
4. After the edit, the guidance cells of the three rows contain, verbatim, the probe strings listed in section 6 — you verify this mechanically with grep.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` lines 151–153 — the three rows you extend.
- The plan's D8/D9 at the path above.

## 4. Change list and needed interfaces — verbatim texts

The three current rows read (context, do not edit the When/Class/Fixability cells):

```
| `pagespeed` | `band` `poor` in pagespeed-ranked.json (written by `scripts/rank-pagespeed.ts` from `data/cwv-thresholds.yaml`) | `error` | `review-needed` | Poor Core Web Vitals band. A lab-only poor result stays `error` and keeps its `lab` source label. Keep review-needed by default because tradeoffs vary by app architecture. |
| `pagespeed` | `band` `needs_improvement` in pagespeed-ranked.json (`rank-pagespeed.ts` under `cwv-thresholds.yaml`) | `warning` | `review-needed` | Needs-improvement band on a measured metric. Keep review-needed by default because tradeoffs vary by app architecture. |
| `pagespeed` | `band` `good`, measured non-CWV lab facts without a band (TBT, FCP, Speed Index, score, opportunities, or run warnings), or a slot coverage note with no measured value (`rank-pagespeed.ts` under `cwv-thresholds.yaml`) | `info` | `review-needed` | Good band, unbanded lab facts, or coverage/status facts. Keep review-needed by default because tradeoffs vary by app architecture. |
```

Append to the **poor row's** guidance cell, after the existing text, exactly:

```
 Name a source file as the cause only when the LCP element's snippet in `lcp_diagnosis` is found in a component the failing route renders; otherwise the finding names the element instead of a file. When `lcp_spread` low and high fall in different bands the slot is unstable: the finding names the opportunities and URLs in `slowest_sample_opportunities` as seen on slow samples, and the kept sample's numbers are not the evidence. An opportunity carrying LCP savings on a poor slot is a candidate cause, named with its item `urls`. Never call a lab value from another run a regression or improvement or tie it to a change: state both runs with their collection times, and confirming a suspected lab regression needs both builds tested side by side at the same time.
```

Append to the **needs_improvement row's** guidance cell, after the existing text, exactly:

```
 Name a source file as the cause only when the LCP element's snippet in `lcp_diagnosis` is found in a component the failing route renders; otherwise the finding names the element instead of a file. When `lcp_spread` low and high fall in different bands the slot is unstable: the finding names the opportunities and URLs in `slowest_sample_opportunities` as seen on slow samples, and the kept sample's numbers are not the evidence. Never call a lab value from another run a regression or improvement or tie it to a change: state both runs with their collection times, and confirming a suspected lab regression needs both builds tested side by side at the same time.
```

Append to the **good row's** guidance cell, after the existing text, exactly:

```
 When `lcp_spread` low and high fall in different bands the slot is unstable: the finding names the opportunities and URLs in `slowest_sample_opportunities` as seen on slow samples, and the kept sample's numbers are not the evidence. Never call a lab value from another run a regression or improvement or tie it to a change: state both runs with their collection times, and confirming a suspected lab regression needs both builds tested side by side at the same time.
```

- Chunks that must land first: none.
- Paths this unit owns: the one triage file only.
- Shared test resource: none.
- Consumed output of other units: none — the field names are plan-locked strings.
- Commit A created this worktree at: `25d26013e948ca44bd2e9a299d3ab0809794f930`.

## 5. Do-not, reasons and exceptions

- Do not edit the Process steps, `spider-findings-ingest.md`, any other doc, or any script or test: D9 fixes the scope; the rules name their own evidence inside the rows. Exception: a revised brief from A.
- Do not rephrase the verbatim texts, fix other typos, or touch severity/banding: the wording is the artifact under review; a minimal diff is the leaf's scope discipline. Exception: a revised brief.
- Return a mismatch with evidence to the plan author instead of changing scope; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 25d26013e948ca44bd2e9a299d3ab0809794f930` and make the unit's returned commit once.
- Run commands unattended: write no command that waits on a human; write no poll or sleep loop; re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. No human answers your commands; there is no exception.
- Do not start other agents or subagents; do not stop processes by command-line pattern (`pkill -f`, `killall`): the pattern matches other lanes' runs.

Reasons and exceptions restated: the wording is the artifact, the minimal diff is the leaf's scope discipline, stashes cross-contaminate sibling workers, and unattended execution is required because no human is present — each exception is a revised brief from A, none for the process rules.

## 6. Ordered steps

1. Read `ponytail.md`, the plan's D8/D9, and the three rows.
2. Apply the three appends exactly as written in section 4 (acceptance: the grep probes below all match).
3. Verify mechanically, from the worktree root:

```
grep -c 'snippet in `lcp_diagnosis` is found in a component the failing route renders' .claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md   # must print 2
grep -c 'slowest_sample_opportunities` as seen on slow samples' .claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md   # must print 3
grep -c 'tested side by side at the same time' .claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md   # must print 3
grep -c 'An opportunity carrying LCP savings on a poor slot is a candidate cause' .claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md   # must print 1
```

Paste the four counts in your report (criterion 4).
4. Commit your chunk as ONE commit with message starting `docs(test-audit-technical-seo)`; include the commit ID in your report.

Advisory size: 1 file, under 6 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

The grep probes above are your verification. This unit edits no code, so it runs no test command; A reruns the doc tests that read this file separately.

## 8. Done-when, evidence and report

Done when: criteria 1–4 hold, the grep counts are 2/3/3/1, and your one commit contains exactly the triage file. Report back the commit ID, the pasted grep counts, and the four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Brief-8: chrome uniqueness scope (#14)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/live-replay`. Brief path: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/brief-8.md`.

## 1. Goal

Fix blocker #14 in-branch per operator decision: chrome-copy
cross-site uniqueness applies ONLY to strings of 4+ words; short
conventional labels (Menu, Home, Contact, Page not found, etc.) are
exempt. Re-verify the defect on current main FIRST (chrome-copy
churned since rehearsal R7).

## 2. Numbered acceptance criteria

- AC1: re-verification evidence on the current tree: two sites whose
  chrome shares `Menu` / `Page not found` (/short labels) reproduce
  the current failure before the fix (paste the exact halt), or a
  mismatch report with evidence if the defect shape changed.
- AC2: after the fix, short shared labels pass while a genuinely
  repeated 4+ word string still fails. Proven by tests at the check's
  own level (see section 4).
- AC3: existing chrome/audit suites green (no regressions).
- AC4: section-7 command passes.

## 3. Read-first list

- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- `.claude/skills/test-audit-satellite-network/scripts/chrome-repeat.ts`
  (fail-closed cross-site check; `compareChromeStrings` over
  flattened string multisets; hit format
  `site-a:field = site-b:field: "value"`).
- `.claude/skills/_shared/libraries/chrome-copy.ts`
  (`chromeStrings` field selection, `normalizeChromeString`).
- The check's tests (find the file covering `compareChromeStrings` /
  chrome-repeat; extend it, don't invent a second suite).
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

1. The word-count gate in the check or its string selection
   (worker's choice of the smallest correct seam; record why):
   strings under 4 whitespace-separated words never match. Word
   counting must mirror `normalizeChromeString` (lowercase,
   punctuation→space, collapsed) so `Page not found` (3) is exempt
   and any 4+ word repeat still hits.
2. Tests at the check's level: shared short labels pass; shared
   4+ word string fails; mixed case (one short + one long repeat in
   the same pair) fails naming the long one.
3. No instruction/skill changes (check scope only, per the
   decision). No other files.

## 5. Do-not, reasons and exceptions

- Do not redesign uniqueness (no per-field rules, no allowlists of
  specific words): the operator fixed the 4-word rule. A better
  design is a mismatch with evidence. Only a revised brief from B
  authorizes a change.
- Do not touch renderer, fixtures, or review calibration. No exception.
- If AC1 re-verification shows the defect is GONE on current main
  (fixed by chrome-copy churn), stop and return a mismatch with the
  passing evidence instead of inventing work. This is the one
  sanctioned no-op outcome.
- Do not run the live replay or any `claude -p` session. No exception.
- Restated: re-verify first; then the 4-word gate plus tests, or a
  mismatch with passing evidence. Only a revised brief from B
  authorizes a change.

## 6. Ordered steps

1. Reproduce on current main code with two colliding chrome files
   (red, AC1) or return the no-op mismatch.
2. Implement the gate; new tests green; existing suites green.
3. Section-7 command; paste results.

Advisory size: 2-3 files, under 14 turns. Work clearly beyond it
returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree:

```bash
AKROGON_BASE=9656ff4f29f7a5e6b7986932bbb75f18adf1c9a2
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus the targeted chrome/audit test commands for red/green evidence.
B runs the full suite separately.

## 8. Done-when, evidence and report

Done when AC1-AC4 hold (or the sanctioned no-op mismatch) with
pasted evidence and a passing section-7 run. No end-to-end artifact
is owed by this brief. Limitations and unverified criteria stay
explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

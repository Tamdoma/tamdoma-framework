# Brief 7 — second-agent acceptance + final decisions

Read this whole brief before editing. Follow sections 5 and 6. Reread section 8 and fill its report before returning.

## 1. Goal

Produce the final decision table for all 36 `true` rows in `<LEAF>/implementation/scan.md` (plan D4-D6; leaf `write-content-contradictions`). You are the accepting second agent: you propose nothing new, you accept or reject the judge's picks on no-evidence rows, you score the judge blind on evidenced rows, and you confirm stale-fact source quotes. No code edits.

## 2. Numbered acceptance criteria

1. `<LEAF>/implementation/decisions.md` exists with one block per `true` row R1..R65 (true subset), each carrying: `final_side` (A/B/none), `basis` (`evidence` / `policy` / `tie` / `sibling` / `seed`), `second_agent` (`accept` / `reject: breaks-named-reader` / `reject: not-same-case` / `reject: real-tie`), `judge_blind` (`agree` / `disagree`, recorded on every row the judge picked — needed for the blind score), `commit_prefix` (`none` / `k4-policy:` / `k4-tie:`), `files_to_edit` (in-skill paths only), and `evidence_cite` (from evidence.md when evidenced).
2. Decision rules applied exactly:
   - `evidence_class` present and `chosen_side` set in evidence.md → `final_side` = evidence choice, `basis: evidence`, `commit_prefix: none`. Judge agreement still recorded.
   - `evidence_class: none` + judge pick → accept unless a typed rejection applies; accepted → `basis: policy`, `commit_prefix: k4-policy:`.
   - Rejection reasons are exactly: `breaks-named-reader` (row becomes evidenced for the other side — record the reader `file:line`), `not-same-case` (row reclassed `unsure`, `final_side: none`, no fix), `real-tie` (goes to count rule).
   - Count rule (real ties only): count occurrences of each side's claim inside the text injected for that row's route — the SKILL.md `routes:` entry covering the files the row lives in (default route = kit + `context_loading` targets + those subroutine files). More occurrences wins → `basis: tie`, `commit_prefix: k4-tie:`; equal counts → judge pick stands, `basis: tie`, `k4-tie:`.
   - `provenance: excluded-surface` rows → `basis: sibling` naming the owning leaf (`pagetype-forms` for the IA Page Type mapping column/table in extract-unit-specs.md; `local-coverage-trigger` for extract-unit-specs.md:198). `outside-skill-side` rows → `basis: seed` (recorded, never fixed here).
3. Judge blind score computed and written in the header: agreement count over evidenced rows, e.g. `blind score: 17/22`.
4. Stale-fact rows: for each, re-read the dated primary source named in evidence.md and confirm the quote verbatim; unconfirmed → `final_side: none`, `basis` stays, `note: source unconfirmed`.
5. You write nothing under `issues/` inside the worktree and commit nothing.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `<LEAF>/brief.md`, `<LEAF>/design.md` (rounds 5-6 shapes), `<LEAF>/plan.md`
- `<LEAF>/implementation/scan.md`, `evidence.md`, `judge-picks.md`, `pins.md`
- Worktree for reading: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/write-content-contradictions-u1`

## 4. Change list and needed interfaces

Writes only: `<LEAF>/implementation/decisions.md`. `<LEAF>` = `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/write-content-contradictions`. Prerequisites: scan.md, evidence.md, judge-picks.md (all landed).

## 5. Do-not, reasons and exceptions

- Do not pick sides yourself or overturn evidence; your power is accept/reject-with-reason on no-evidence rows plus the count rule. Exception: `breaks-named-reader` upgrades the row to evidenced with the reader cited.
- Do not touch rows classed `look-alike`/`unsure` — they change nothing. Exception: `not-same-case` rejection on a `true` row reclassifies it.
- Do not edit or commit worktree files. Exception: none.
- `files_to_edit` must name only paths under `.claude/skills/write-content/`; a row needing an outside edit is `basis: seed`, no fix. Exception: none.
- Restated: accept/reject/score/confirm only; evidence and typed rules decide, not your preference.

## 6. Ordered steps

1. Read scan.md, evidence.md, judge-picks.md. Under 60 turns.
2. Score judge blind agreement on evidenced rows; write the header score.
3. Per no-evidence row: apply accept/typed-reject; on real ties run the occurrence count (grep the injected route set per SKILL.md routes).
4. Re-read stale-fact primary sources and confirm quotes (2.4).
5. Write decisions.md.

## 7. Commands

No code changes: `test_changed` does not apply. `grep -rn`, `sed -n` freely.

## 8. Done-when, evidence and report

decisions.md covers every true row with all fields; blind score in header. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

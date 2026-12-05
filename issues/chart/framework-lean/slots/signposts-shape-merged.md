# Signposts that show where each answer leads: merged (A, B, C, D), 2026-12-05

Sources: signposts-shape-{A,B,C,D}.md. Proposed design for an akrogon seed; the seed's Operator decision holds only the operator's words.

## Agreed

- Place (A, B, C, D): rewrite the first sentence of the signposts light exception in `skills/chart-issues/assets/questions.md`; the full round already has pitfalls and drawings, the signposts round is the part that strips them. Follow-through in `assets/autopilot.md`. No new file, script or scorer.
- One text block per question, about 60 columns, always shown, replacing the option bullets (B, D; A, C close). Each option is a branch with its code and `(rec)` on one, and one-line rows:
  - `leads`: where this route moves the system, the default the operator will see again; no dates (A, B, C, D).
  - `avoids`: the trap this route removes and what removes it (A, B, C, D).
  - `opens`: the trap it invites, or `nothing found` (B; C `cost`; D "what it exposes").
  - `undo`: `free`, `costly after <named event>` or `one-way`, naming who must change what (B, C, D).
- Weight without a score (A, B, C, D): the block's header holds the count of charts and forks the answer steers, which must equal the entries in one `Steers:` line under the block (chart: fork), plus the `undo` rows. A high count with a one-way option is a heavy question.
- Shared consequences are printed once; "the same" and `nothing found` are valid rows; numbers only with a measured source; conditional consequences stay conditional (B, D).
- A question whose branches lead to the same place is dropped, not drawn (A, D).
- Follow-through (A, B, C, D): each semi-autopilot pick cites the signpost option and the row it follows ("per S1a, avoids <trap>"). The existing pass-end line adds one clause: options followed with counts, and any `opens` trap that showed up or assumption that failed (B, D; C a short Path taken block).
- Proof (B, C, D): one small end-to-end charting run under semi-autopilot on a throwaway repo, read by a reviewer: every question shows the block with its rows within 60 columns, the header count matches `Steers:`, a later fork pick cites an option and row, the pass-end line lists options followed. A record, not a permanent test (#187).
- Risks: length (one line per row, at most three options, four to seven questions, the block replaces bullets and prose), false precision (no dates or scores, sourced numbers, traps that showed up reported back), one-sided rows (each consultant names one trap per recommended option in the existing missed-angles exchange) (B, C, D).

## Differ

- Fixed row labels (B, C) or content cues (D). A takes fixed labels: the operator scans the same four words every time.
- Diagram skip for a flat keep/strike table (C) or never (B, D). A takes never for signposts; a needs-sheet table is not a signpost.
- Store the chosen branch verbatim under `## Taken` (C) or rely on the stored round (B, D). A takes B, D: the record already keeps the questions with their options.

## Sources

- C: Vano, TalkingTech, 2026-09-22: "how expensive is it to undo? A two-way-door decision can be delegated and made quickly."
- B: Hansen, goat-flow decision record template 1.19.0, 2026-11-22: "Whether this is a one-way or two-way door, plus rollback or revisit triggers."
- B: Davidson, O'Reilly Radar, 2026-10-02: decision records help "as long as they don't turn every decision into a courtroom transcript".
- D: Integral-Productivity architecture plugin ADR-0008 review, 2026-11-13: "no reversibility row"; the fix named "call sites to repoint".
